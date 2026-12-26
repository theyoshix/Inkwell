"""Make the offline thesaurus (src/assets/thesaurus/thesaurus.bin) from Open
English WordNet, dropping what a thesaurus doesn't need.

    python -I scripts/thesaurus.py <folder of the unpacked JSON release>

The release is english-wordnet-<year>-json.zip, from
https://github.com/globalwordnet/english-wordnet/releases ; its licence is in
src/assets/thesaurus/LICENSE.txt and must travel with the data, so it's the
file's first part. The rest is described in src/features/thesaurus/data.ts,
which reads it. The file is gzip; it isn't called .gz because web servers
unpack those on the way.
"""

import gzip
import json
import re
import sys
from pathlib import Path

SOURCE = Path(sys.argv[1])
OUT = Path(__file__).parent.parent / "src/assets/thesaurus"
DEFINITION_MAX = 110
POS = {"n": "n", "v": "v", "a": "a", "s": "a", "r": "r"}

entries: dict = {}
synsets: dict = {}
for f in sorted(SOURCE.glob("*.json")):
    data = json.loads(f.read_text("utf8"))
    if f.name.startswith("entries"):
        entries.update(data)
    elif f.name != "frames.json":
        for s in data.values():
            s["kind"] = f.stem
        synsets.update(data)


def concept(word: str, pos: str, contains: str) -> str:
    """The id of the synset a label like "disparagement" stands for."""
    return next(s["synset"] for s in entries[word][pos]["sense"] if contains in synsets[s["synset"]]["definition"][0])


SLUR = concept("ethnic slur", "n", "slur")
AMERICAN = concept("American spelling", "n", "United States")
BRITISH = concept("British spelling", "n", "UK")
# Slurs against peoples and groups are left out altogether. The release labels
# some; its other label, "disparagement", is on "critic" and "gorilla" too, so
# the rest are found by how they're defined, or are named here.
HATEFUL = re.compile(r"\b(slur|(offensive|derogatory|disparaging|insulting|contemptuous)[\w, ]* (term|name|word|terms|names) |rich in melanin)", re.I)
NEVER = {
    "coon", "darky", "darkie", "darkey", "nigger", "nigga", "nigra", "piccaninny", "pickaninny", "picaninny", "sambo", "jigaboo", "spade", "spic", "spik", "spick",
    "wetback", "greaser", "chink", "gook", "slant-eye", "coolie", "cooly", "kike", "hymie", "sheeny", "yid", "wop", "dago", "ginzo", "guinea", "greaseball", "kraut", "polack",
    "honky", "honkie", "honkey", "whitey", "redskin", "injun", "squaw", "half-breed", "half-caste", "mulatto", "quadroon", "octoroon", "mongoloid", "wog", "paki", "raghead", "towelhead",
    "faggot", "fag", "fagot", "faggoty", "pansy", "poof", "poove", "pouf", "nance", "queen", "queer", "dyke", "dike", "butch", "tranny", "shemale", "retard", "retarded", "cretin", "negro", "negress", "negroid", "gyp", "gip", "gypped", "spaz", "jap", "abo", "eskimo",
}  # fmt: skip
# Ordinary words that are only sometimes slurs keep their other meanings.
ORDINARY = {"spade": "shovel|suit|playing", "guinea": "coin|money|fowl|bird", "queen": "monarch|sovereign|female|chess|card|insect", "queer": "odd|strange|unusual|beyond", "pansy": "plant|flower", "dike": "barrier|water", "dyke": "barrier|water", "chink": "opening|sound|crack|narrow|make", "pouf": "seat|hair|cushion", "fag": "tire|exhaust|cigarette", "butch": "hair"}  # fmt: skip
# Kinds of noun where a lone compound ("acid-base indicator") is a term, not a word to choose.
TECHNICAL = ("noun.plant", "noun.animal", "noun.substance", "noun.state", "noun.cognition", "noun.act", "noun.communication", "noun.group", "noun.process", "noun.quantity", "noun.location")

usable = re.compile(r"^[a-z][a-z' -]*$")


def tidy(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    return text if len(text) <= DEFINITION_MAX else text[:DEFINITION_MAX].rsplit(" ", 1)[0].rstrip(",;:( ") + "…"


# What each word is marked with in each synset: "~" American spelling, "^" British.
marks: dict = {}
opposites: dict = {}
sense_word = {s["id"]: (w, s["synset"]) for w, e in entries.items() for p in e.values() for s in p["sense"]}
for word, entry in entries.items():
    for part in entry.values():
        for sense in part["sense"]:
            about = set(sense.get("exemplifies", [])) | set(synsets[sense["synset"]].get("exemplifies", []))
            mark = "~" if AMERICAN in about and BRITISH not in about else "^" if BRITISH in about and AMERICAN not in about else ""
            marks[word, sense["synset"]] = None if SLUR in about else mark
            for a in sense.get("antonym", []):
                if a in sense_word:
                    opposites.setdefault(sense["synset"], []).append(sense_word[a][0])

# The release labels "colour" but not "colour of law" or "colouration": those take the label of the word in them.
# Only where nearly all its meanings have it: "story" is also a floor, but a life story is one everywhere.
uses: dict = {}
for (word, _), mark in marks.items():
    uses.setdefault(word, []).append(mark or "")
spelled = {w: m for w, all_ in uses.items() for m in "~^" if len(w) > 4 and all_.count(m) > 0.7 * len(all_)}
OUR = re.compile(r"(col|fav|hon|hum|lab|neighb|behavi|harb|arm|vap|od)our")
SUFFIX = re.compile(r"(s|ed|ing|ation|ful|less|able|ist|ize|ise|y|er|ly|ite|al)$")


def label(word: str, id_: str) -> str:
    """The spelling label of a word in a meaning, if it has one."""
    if OUR.search(word):
        return "^"
    if word in ("discolor", "tricolor"):
        return "~"
    mark = marks.get((word, id_))
    if mark:
        return mark
    for part in re.split(r"[ -]", word):
        for w in (part, SUFFIX.sub("", part)):
            if w in spelled and w != word:
                return spelled[w]
    return ""


def allowed(word: str, id_: str) -> bool:
    """Whether a word can be offered in a meaning."""
    if not usable.match(word) or marks.get((word, id_), "") is None:
        return False
    return word not in NEVER or word in ORDINARY and re.search(ORDINARY[word], synsets[id_]["definition"][0]) is not None


kept: dict = {}
for id_, s in synsets.items():
    if HATEFUL.search(s["definition"][0]):
        continue
    words = [w + label(w, id_) for w in s["members"] if allowed(w, id_)]
    if not words or len(words) == 1 and " " in words[0] and s["kind"] in TECHNICAL:
        continue
    kept[id_] = words
number = {id_: i for i, id_ in enumerate(kept)}


def refs(ids: list) -> str:
    return " ".join(str(number[i]) for i in ids if i in number)


lines = []
for id_, words in kept.items():
    s = synsets[id_]
    against = [w for w in dict.fromkeys(opposites.get(id_, [])) if usable.match(w)]
    line = [POS[s["partOfSpeech"]], tidy(s["definition"][0]), ";".join(words), refs(s.get("similar", []) + s.get("also", [])), refs(s.get("hypernym", [])), ";".join(against)]
    lines.append("\t".join(line).rstrip("\t"))

index, forms = [], []
for word, entry in sorted(entries.items()):
    ids = [number[s["synset"]] for p in entry.values() for s in p["sense"] if s["synset"] in number and allowed(word, s["synset"])]
    if usable.match(word) and ids:
        index.append(f"{word}\t{' '.join(map(str, dict.fromkeys(ids)))}")
        for p, part in entry.items():
            irregular = [f for f in part.get("form", []) if usable.match(f)]
            if irregular and p[0] in "nva":
                forms.append(f"{word}\t{p[0]}\t{' '.join(irregular)}")

notice = (OUT / "LICENSE.txt").read_text("utf8").strip()
text = "\n===\n".join([notice, "\n".join(lines), "\n".join(index), "\n".join(forms)])
packed = gzip.compress(text.encode("utf8"), 9, mtime=0)
(OUT / "thesaurus.bin").write_bytes(packed)
print(f"{len(lines)} meanings, {len(index)} words, {len(forms)} with irregular forms; {len(text) / 1e6:.1f} MB, {len(packed) / 1e6:.2f} MB packed")
