"""Is the customer writing in English or in Tagalog/Taglish? A small word list is enough: any
Tagalog function word means it isn't plain English."""

import re

# Function words only. "may", "at" and "so" are left out because they're also English.
MARKERS = {
    "po", "opo", "oo", "ang", "ng", "mga", "sa", "ko", "ako", "akin", "aking", "mo", "ka", "ikaw",
    "kayo", "kami", "tayo", "namin", "natin", "niyo", "nyo", "ninyo", "inyong", "inyo", "aming",
    "ating", "nila", "sila", "siya", "yung", "yun", "yan", "ito", "iyon", "na", "pa", "ba",
    "hindi", "wala", "walang", "kasi", "lang", "naman", "pwede", "puwede", "paano", "pano",
    "kailan", "kelan", "nasaan", "nasan", "bakit", "magkano", "salamat", "magandang", "sige",
    "huwag", "wag", "ay", "si", "ni", "kung", "para", "bukas", "ngayon", "daw", "raw", "din", "rin",
}  # fmt: skip


def tagalog_words(text: str) -> int:
    return sum(w in MARKERS for w in re.findall(r"[a-zñ]+", text.lower()))


def customer_language(messages: list[str]) -> str | None:
    """ "english", "filipino" or None (can't tell yet), from the latest message that shows it.
    Messages like "3851" or "TRK-10102" say nothing, so the one before them decides."""
    for text in reversed(messages):
        if tagalog_words(text):
            return "filipino"
        if len(re.findall(r"\b[a-z']{2,}\b", text.lower())) >= 3:
            return "english"
    return None
