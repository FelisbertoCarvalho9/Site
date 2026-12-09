const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../site-core.js');
const product = { name: 'Hortênsia', nameEn: 'Hydrangea', category: 'natureza', label: 'Toalha de mesa', labelEn: 'Tablecloth', size: '260 × 180 cm' };

test('search finds Portuguese accents and English names in either language', () => {
  assert.ok(core.matchesProduct(product, 'all', ' HORTENSIA '));
  assert.ok(core.matchesProduct(product, 'natureza', 'hydrangea'));
  assert.ok(core.matchesProduct(product, 'all', 'tablecloth'));
  assert.ok(core.matchesProduct(product, 'all', '260'));
  assert.equal(core.matchesProduct(product, 'presentes', 'hydrangea'), false);
  assert.equal(core.matchesProduct(product, 'all', 'papoila'), false);
});
test('an empty search shows every product in the selected category', () => {
  assert.ok(core.matchesProduct(product, 'natureza', ''));
  assert.ok(core.matchesProduct(product, 'all', ''));
});
test('product links preserve names, sizes and collection context', () => {
  const href = core.productInquiry('../', { name: 'Atlântico & flores', size: '300 × 180 cm' });
  const url = new URL(href, 'https://example.com/produtos/');
  assert.equal(url.pathname, '/contacto/');
  assert.deepEqual(core.enquiryContext(url.search), { piece: 'Atlântico & flores', size: '300 × 180 cm', type: 'colecao' });
});
test('pieces without a catalogue size do not invent dimensions', () => {
  assert.equal(new URL(core.productInquiry('./', {name:'Bastidores'}), 'https://example.com/').searchParams.has('medidas'), false);
});
test('classes and visits retain their enquiry type', () => {
  assert.equal(core.enquiryContext('?tipo=aulas').type, 'aulas');
  assert.equal(core.enquiryContext('?tipo=visita').type, 'visita');
  assert.equal(core.enquiryContext('?tipo=invalid').type, 'medida');
  assert.equal(core.enquiryContext('?peca=Folha&tipo=invalid').type, 'colecao');
});
test('URL input is bounded and returned as text', () => {
  const context = core.enquiryContext('?peca=' + encodeURIComponent('<img src=x>' + 'a'.repeat(200)) + '&medidas=' + '1'.repeat(200));
  assert.equal(context.piece.length, 150);
  assert.ok(context.piece.startsWith('<img src=x>'));
  assert.equal(context.size.length, 100);
});
test('Portuguese enquiry encodes symbols and preserves all requested details', () => {
  const result = core.prepareEnquiry({name:'Ana & João',email:'ana+teste@example.com',piece:'Hortênsia',size:'260 × 180 cm',message:'Flores & folhas?\nPara oferecer.'}, 'Uma peça da coleção');
  const url = new URL(result.mailto);
  assert.equal(url.pathname, 'casarealbordados@gmail.com');
  assert.equal(url.searchParams.get('subject'), result.subject);
  assert.equal(url.searchParams.get('body'), result.body);
  assert.match(result.body, /Nome: Ana & João/);
  assert.match(result.body, /Medidas: 260 × 180 cm/);
  assert.match(result.body, /Flores & folhas\?\nPara oferecer\./);
});
test('English requests use English labels and omit empty optional fields', () => {
  const result = core.prepareEnquiry({name:'Sam',email:'sam@example.com',message:'I would like to join.'}, 'Embroidery classes', 'en');
  assert.match(result.body, /^Hello, Casa Real Bordados!/);
  assert.match(result.body, /Name: Sam/);
  assert.match(result.body, /Enquiry: Embroidery classes/);
  assert.doesNotMatch(result.body, /Piece:|Size:/);
  assert.equal(result.copy, `${result.subject}\n\n${result.body}`);
});
test('line breaks in URL-derived references cannot add email headers', () => {
  const result = core.prepareEnquiry({piece:'Folha\r\nBcc: other@example.com',message:'A question'}, 'Collection\nitem');
  assert.doesNotMatch(result.subject, /[\r\n]/);
  assert.equal(new URL(result.mailto).searchParams.has('bcc'), false);
});
