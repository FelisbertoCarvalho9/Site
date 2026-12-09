from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
out = root / 'images' / 'collection'
out.mkdir(exist_ok=True)
reader = PdfReader(root / 'images' / 'nature_collection.pdf')
names = ['folha', 'hortensia', 'flores', 'protea', 'passaros', 'malmequer', 'atlantico', 'pacifico', 'amor', 'lirio', 'paeonia', 'rosas', 'uva', 'papoila', 'dourada', 'orquidea']
for page, name in zip(reader.pages[4:20], names):
    photos = [x.image for x in page.images if x.image.width > 500 and x.image.height > 500]
    for i, image in enumerate(photos):
        image = ImageOps.exif_transpose(image).convert('RGB')
        image.thumbnail((1200, 1440))
        image.save(out / f'{name}{"-detail" if i == 0 else ""}.webp', 'WEBP', quality=83)
        if i > 0:
            thumb = image.copy()
            thumb.thumbnail((640, 853))
            thumb.save(out / f'{name}-thumb.webp', 'WEBP', quality=79)
atelier = root / 'images' / 'atelier'
atelier.mkdir(exist_ok=True)
for image, name in zip(reader.pages[2].images, ['drawing', 'stitching', 'artisans', 'design']):
    im = image.image.convert('RGB')
    im.thumbnail((1200, 1400))
    im.save(atelier / f'{name}.webp', 'WEBP', quality=86)
used = {'logo', 'felisberto', 'runners', 'bastidores', 'colares', 'toalhab', 'sacos', 'b4'}
for source in (root / 'images').iterdir():
    if source.suffix.lower() not in ['.jpg', '.jpeg', '.png'] or source.stem.lower() not in used:
        continue
    im = ImageOps.exif_transpose(Image.open(source))
    if source.stem.lower() == 'logo':
        im = im.crop(im.getbbox())
        im.thumbnail((256, 256))
    else:
        im.thumbnail((1400, 1600))
    im.save(atelier / f'{source.stem.lower()}.webp', 'WEBP', quality=84)
    if source.stem.lower() != 'logo':
        thumb = im.copy()
        thumb.thumbnail((640, 853))
        thumb.save(atelier / f'{source.stem.lower()}-thumb.webp', 'WEBP', quality=79)
(root / 'tmp').mkdir(exist_ok=True)
sheet = Image.new('RGB', (1000, 1000), 'white')
draw = ImageDraw.Draw(sheet)
for i, path in enumerate(list(out.glob('*.webp'))[:20]):
    im = Image.open(path)
    im.thumbnail((190, 210))
    x, y = (i % 5) * 200, (i // 5) * 250
    sheet.paste(im, (x, y))
    draw.text((x, y + 215), path.stem, fill='black')
sheet.save(root / 'tmp' / 'collection.jpg')
print('Prepared', len(list(out.glob('*.webp'))), 'catalogue photos and atelier assets')
