"""Check static routes, fragments, image assets and important accessibility markup."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json

ROOT = Path(__file__).resolve().parents[1]
PAGES = ['index.html', 'produtos/index.html', 'sobre/index.html', 'contacto/index.html']
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}
FILTERS = {'all', 'natureza', 'casa', 'presentes', 'momentos'}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path, self.elements, self.stack, self.errors = path, [], [], []

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if len(attrs) != len(data):
            self.errors.append(f'duplicate attribute on {tag}')
        if 'data-en' in data and any('data-en' in parent for _, parent in self.stack):
            self.errors.append('nested translation could replace an interactive element')
        self.elements.append((tag, data))
        if tag not in VOID:
            self.stack.append((tag, data))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()
        elif tag not in VOID:
            self.errors.append(f'unexpected closing tag: {tag}')


def main():
    pages = {}
    errors = []
    total_links = total_images = 0
    for relative in PAGES:
        path = ROOT / relative
        source = path.read_text(encoding='utf-8')
        page = Page(path)
        page.feed(source)
        if '\ufffd' in source:
            page.errors.append('invalid replacement character in page text')
        if page.stack:
            page.errors.append('unclosed HTML elements')
        ids = [data['id'] for _, data in page.elements if 'id' in data]
        if any(count > 1 for count in Counter(ids).values()):
            page.errors.append('duplicate IDs')
        if sum(tag == 'h1' for tag, _ in page.elements) != 1:
            page.errors.append('expected one primary heading')
        scripts = [attrs.get('src', '') for tag, attrs in page.elements if tag == 'script' and 'src' in attrs]
        if len(scripts) != 2 or not scripts[0].endswith('site-core.js') or not scripts[1].endswith('script.js'):
            page.errors.append('shared logic must load before interactive controls')
        for tag, attrs in page.elements:
            if tag == 'img' and 'alt' not in attrs:
                page.errors.append('image without alternative text')
            if tag in {'input', 'select', 'textarea'} and attrs.get('type') != 'hidden':
                labels = [a.get('for') for t, a in page.elements if t == 'label']
                if attrs.get('id') not in labels and 'aria-label' not in attrs:
                    page.errors.append('unlabelled form control')
            if attrs.get('target') == '_blank' and 'noopener' not in attrs.get('rel', ''):
                page.errors.append('external window missing noopener')
            if tag == 'iframe':
                page.errors.append('video or PDF loaded before visitor interaction')
        pages[path.resolve()] = page
    for path, page in pages.items():
        for tag, attrs in page.elements:
            refs = [(key, attrs[key]) for key in ['href', 'src'] if key in attrs]
            refs += [(key, '../images/' + attrs[key] if path.parent != ROOT else './images/' + attrs[key]) for key in ['data-image', 'data-detail'] if key in attrs and tag == 'a']
            for key, value in refs:
                url = urlsplit(value)
                if url.scheme or url.netloc:
                    continue
                target = (path.parent / unquote(url.path)).resolve() if url.path else path
                if target.is_dir():
                    target = target / 'index.html'
                if not target.is_file():
                    page.errors.append(f'missing local asset: {value}')
                if tag == 'a':
                    total_links += 1
                if tag == 'img':
                    total_images += 1
                if url.fragment and target in pages:
                    target_ids = {a.get('id') for _, a in pages[target].elements}
                    is_filter = target == ROOT / 'produtos/index.html' and url.fragment in FILTERS
                    if url.fragment not in target_ids and not is_filter:
                        page.errors.append(f'missing anchor: {value}')
        errors.extend(f'{path.relative_to(ROOT)}: {error}' for error in page.errors)
    products = [a for t, a in pages[(ROOT / 'produtos/index.html').resolve()].elements if t == 'a' and 'product-open' in a.get('class', '')]
    if len(products) != 22 or len({p['data-id'] for p in products}) != 22:
        errors.append('collection must contain 22 unique product records')
    if len([p for p in products if p['data-category'] == 'natureza' and p.get('data-size')]) != 16:
        errors.append('each of the 16 catalogue tablecloths needs a size')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(json.dumps({'pages':len(pages), 'local_links_and_product_assets_checked':total_links, 'image_references_checked':total_images, 'products':len(products), 'tablecloths_with_measurements':16, 'errors':0}))


if __name__ == '__main__':
    main()
