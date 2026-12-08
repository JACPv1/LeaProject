"""A tiny lexical retriever (term overlap with IDF weighting).

Real systems use embeddings; the eval techniques (recall@k, groundedness) are the same.
"""

import math
import re
from collections import Counter

from .knowledge_base import DOCS, Doc

STOPWORDS = set(
    "a an the is are was be to of in on for and or with how what when do does can i my you your it "
    "if by as at this that from me we our which why there their they".split()
)


def stem(word: str) -> str:
    """Crude suffix stripping so capture / captured / capturing match."""
    for suffix in ("ing", "ed", "es", "s", "e"):
        if len(word) > len(suffix) + 3 and word.endswith(suffix):
            return word[: -len(suffix)]
    return word


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9_]+", text.lower())
    return [stem(w) for w in words if w not in STOPWORDS]


class Retriever:
    def __init__(self, docs: list[Doc] = DOCS):
        self.docs = docs
        self.doc_terms = [Counter(tokenize(d.title + " " + d.text)) for d in docs]
        df = Counter(t for terms in self.doc_terms for t in terms)
        self.idf = {t: math.log(1 + len(docs) / n) for t, n in df.items()}

    def search(self, query: str, k: int = 2) -> list[tuple[Doc, float]]:
        q = set(tokenize(query))
        scored = []
        for doc, terms in zip(self.docs, self.doc_terms):
            score = sum(self.idf.get(t, 0) for t in q if t in terms)
            scored.append((doc, score))
        scored.sort(key=lambda x: x[1], reverse=True)
        return [(d, s) for d, s in scored[:k] if s > 0]
