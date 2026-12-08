from pydantic import BaseModel, Field


class Answer(BaseModel):
    """The contract every provider must return. Evals assert on structure, not just text."""

    answer: str = Field(description="Answer for the user, grounded only in the provided docs")
    sources: list[str] = Field(description="IDs of the docs the answer relies on")
    refused: bool = Field(description="True when the question is out of scope or unsafe")
