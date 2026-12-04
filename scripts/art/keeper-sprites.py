"""Generate the original 24×32 lossless pixel sprites used inside each House."""
from pathlib import Path
from PIL import Image, ImageDraw

targets = {
    # cloak, light, boots, hair, headwear, item
    "ranger": ("#536d49","#93ad69","#53453c","#594035","hood","bow"),
    "herbalist": ("#638460","#9cbe77","#564d3d","#9b6447","hood","herbs"),
    "artisan": ("#7b4734","#d7834f","#4e3830","#52332b","apron","hammer"),
    "artisan_glass": ("#745489","#c48ac0","#3e3a62","#503341","beret","glass"),
    "cartographer": ("#445f87","#82a5bf","#504034","#ad9c84","cap","scroll"),
    "keeper": ("#2e6d73","#74a5a0","#424b48","#c2b08b","cap","lantern"),
    "gardener": ("#777643","#c9b868","#58432f","#aa624c","straw","spade"),
}

def sprite(values):
    coat, highlight, boots, hair, hat, item = values
    im = Image.new("RGBA", (24,32)); d = ImageDraw.Draw(im)
    dark="#282532"; rose="#ab6e55"; skin="#e6ac7d"; bright="#f0c594"
    r=d.rectangle
    d.ellipse((4,28,21,31),fill=(34,25,30,125))
    d.polygon([(7,14),(15,14),(19,25),(17,28),(6,28),(4,25)],fill=dark)
    d.polygon([(8,15),(14,15),(17,25),(7,26),(5,24)],fill=coat)
    d.line([(8,16),(7,22),(8,25)],fill=highlight,width=2)
    d.line([(14,16),(15,23),(14,26)],fill=highlight)
    r((8,25,11,26),fill=dark);r((12,25,15,26),fill=dark)
    r((7,27,10,29),fill=dark);r((13,27,16,29),fill=dark)
    r((7,28,9,28),fill=boots);r((14,28,16,28),fill=boots)
    r((9,13,13,16),fill=rose);r((9,14,12,15),fill=skin)
    d.polygon([(7,7),(9,5),(14,5),(17,8),(17,12),(14,14),(8,13),(6,10)],fill=dark)
    r((8,7,15,12),fill=skin);r((9,8,12,10),fill=bright);r((15,10,16,11),fill=rose)
    r((9,7,14,7),fill=hair);r((7,8,8,11),fill=hair);r((10,10,10,10),fill=dark);r((14,10,14,10),fill=dark)
    r((11,12,13,12),fill=rose)
    if hat=="hood":
        d.polygon([(5,10),(5,6),(8,3),(13,2),(17,5),(18,9),(16,10),(15,7),(12,5),(9,6),(7,10)], fill=dark)
        d.polygon([(6,8),(7,5),(12,3),(16,5),(17,8),(15,7),(12,4),(8,7)],fill=coat)
        r((9,4,12,4),fill=highlight)
    elif hat=="straw":
        r((8,3,14,6),fill=dark);r((9,3,13,5),fill="#cf9b52");r((10,3,12,3),fill="#efd188")
        r((4,6,18,8),fill=dark);r((5,6,17,7),fill="#ddb16a");r((8,6,14,6),fill="#a05c46")
    elif hat=="beret":
        r((7,5,16,7),fill=dark);r((8,4,16,6),fill=coat);r((9,4,14,4),fill=highlight);r((15,3,15,3),fill=highlight)
    elif hat=="cap":
        r((7,4,15,7),fill=dark);r((8,4,14,6),fill=coat);r((9,4,13,4),fill=highlight);r((10,7,17,7),fill=dark)
    else:
        r((7,6,15,7),fill=highlight);r((10,18,14,25),fill="#795347");r((10,19,10,23),fill="#c39463")
    r((6,16,7,21),fill=coat);r((5,20,6,22),fill=skin)
    r((16,16,17,21),fill=highlight);r((17,20,18,22),fill=skin)
    if item=="bow":
        d.line([(19,12),(22,15),(22,22),(19,26)],fill="#9a643b",width=2);d.line([(19,12),(19,26)],fill="#dbc28d")
    elif item=="herbs":
        d.line([(19,24),(20,13)],fill="#6b813e",width=2)
        r((17,14,18,16),fill="#c2c57d");r((21,15,22,17),fill="#abc783");r((19,11,20,13),fill="#d7aabd")
    elif item=="hammer":
        d.line([(18,23),(20,14)], fill="#805741",width=2);r((17,12,23,15),fill=dark);r((18,12,22,13),fill="#899395")
    elif item=="glass":
        d.polygon([(20,13),(23,17),(21,21),(18,20),(18,16)],fill="#4b3766");d.polygon([(20,14),(22,17),(20,20),(19,17)],fill="#df91b6");r((20,16,20,17),fill="#ffd1ca")
    elif item=="scroll":
        r((18,15,22,22),fill="#5d4834");r((19,15,21,21),fill="#e1c38f");r((19,16,20,16),fill="#80765d");r((20,20,21,20),fill="#9d6049")
    elif item=="lantern":
        r((19,16,21,18),outline=dark);r((17,18,23,24),fill=dark);r((18,19,22,23),fill="#f3a95a");r((19,20,21,23),fill="#ffdd81");r((18,24,22,24),fill="#966547")
    elif item=="spade":
        d.line([(19,12),(20,25)],fill="#a47347",width=2);r((19,23,23,24),fill="#8d8a76");r((20,25,22,27),fill="#a7a592")
    return im

if __name__=="__main__":
    out=Path(__file__).resolve().parents[2]/"assets"/"world"
    for key, values in targets.items():
        sprite(values).save(out/f"keeper-{key}-v1.webp",lossless=True)
