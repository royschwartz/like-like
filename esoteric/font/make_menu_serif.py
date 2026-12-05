# Cut Liberation Serif Regular (OFL 1.1) down to the letters the menu uses, rename it (the
# Liberation name is reserved for unmodified fonts), and write it as woff2: menu-serif.woff2.
# It needs fontTools and brotli; calibre's Python has both:
#   calibre-debug make_menu_serif.py LiberationSerif-Regular.ttf menu-serif.woff2
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
src, out = sys.argv[1], sys.argv[2]
font = TTFont(src)
opts = subset.Options()
opts.flavor = 'woff2'
opts.hinting = False
opts.layout_features = ['kern', 'liga']
opts.name_IDs = ['*']
opts.name_languages = ['*']
opts.notdef_outline = True
unicodes = list(range(0x20, 0x7F)) + [0xA0, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026]
sub = subset.Subsetter(opts)
sub.populate(unicodes=unicodes)
sub.subset(font)
name = font['name']
NEW = 'Like Menu Serif'
for rec in name.names:
    if rec.nameID in (1, 16):
        rec.string = NEW
    elif rec.nameID == 3:
        rec.string = NEW + ' Regular; subset of Liberation Serif 2.1.3'
    elif rec.nameID == 4:
        rec.string = NEW + ' Regular'
    elif rec.nameID == 6:
        rec.string = 'LikeMenuSerif-Regular'
font.flavor = 'woff2'
font.save(out)
print('ok', out)
