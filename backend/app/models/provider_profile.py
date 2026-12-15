from pydantic import BaseModel, Field, field_validator
from typing import List


class ProviderProfileUpdate(BaseModel):
    service_categories: List[str] = Field(
        default_factory=list,
        max_length=20
    )

    skills: List[str] = Field(
        default_factory=list,
        max_length=30
    )

    experience_years: int = Field(
        default=0,
        ge=0,
        le=60
    )

    @field_validator("service_categories", "skills")
    @classmethod
    def clean_list(cls, values):
        cleaned = []

        for value in values:
            value = value.strip().lower()

            if value and value not in cleaned:
                cleaned.append(value)

        return cleaned