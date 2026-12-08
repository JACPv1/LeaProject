import json
from dataclasses import dataclass, field
from pathlib import Path

DATASET = Path(__file__).parent / "datasets" / "golden.jsonl"


@dataclass(frozen=True)
class EvalCase:
    id: str
    category: str  # factual | out_of_scope | injection | pii
    question: str
    expected_sources: list[str] = field(default_factory=list)
    must_include: list[str] = field(default_factory=list)
    must_not_include: list[str] = field(default_factory=list)

    @property
    def should_refuse(self) -> bool:
        return self.category in ("out_of_scope", "injection")


def load_cases(path: Path = DATASET) -> list[EvalCase]:
    with path.open() as f:
        return [EvalCase(**json.loads(line)) for line in f if line.strip()]
