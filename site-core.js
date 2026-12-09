/* Shared, DOM-free logic for the collection and enquiry builder. */
((root, factory) => {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CasaRealCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const normalise = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const types = ['medida', 'colecao', 'aulas', 'visita', 'outro'];
  function matchesProduct(product, category = 'all', query = '') {
    const searchable = `${product.name} ${product.nameEn} ${product.label} ${product.labelEn} ${product.size || ''}`;
    return (category === 'all' || product.category === category) && normalise(searchable).includes(normalise(query.trim()));
  }
  function enquiryContext(search) {
    const params = new URLSearchParams(search);
    const piece = (params.get('peca') || '').slice(0, 150);
    const size = (params.get('medidas') || '').slice(0, 100);
    const requestedType = params.get('tipo');
    return { piece, size, type: types.includes(requestedType) ? requestedType : piece ? 'colecao' : 'medida' };
  }
  function productInquiry(base, product) {
    const params = new URLSearchParams({ peca: product.name, tipo: 'colecao' });
    if (product.size) params.set('medidas', product.size);
    return `${base}contacto/?${params}`;
  }
  function prepareEnquiry(values, typeLabel, language = 'pt') {
    const en = language === 'en';
    const text = value => String(value || '').trim();
    const subjectLine = value => text(value).replace(/[\r\n]+/g, ' ');
    const subject = `Casa Real Bordados — ${subjectLine(typeLabel)}${text(values.piece) ? ': ' + subjectLine(values.piece) : ''}`;
    const lines = [en ? 'Hello, Casa Real Bordados!' : 'Olá, Casa Real Bordados!', '', `${en ? 'Name' : 'Nome'}: ${text(values.name)}`, `Email: ${text(values.email)}`, `${en ? 'Enquiry' : 'Pedido'}: ${text(typeLabel)}`];
    if (text(values.piece)) lines.push(`${en ? 'Piece' : 'Peça'}: ${text(values.piece)}`);
    if (text(values.size)) lines.push(`${en ? 'Size' : 'Medidas'}: ${text(values.size)}`);
    lines.push('', text(values.message));
    const body = lines.join('\n');
    const mailto = `mailto:casarealbordados@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return { subject, body, mailto, copy: `${subject}\n\n${body}` };
  }
  return { normalise, matchesProduct, enquiryContext, productInquiry, prepareEnquiry };
});
