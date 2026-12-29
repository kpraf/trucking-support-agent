"""Is the customer's reply a clear yes? English, Tagalog and Taglish.

Deliberately strict: a "no" word, a condition ("pero", "but"), a different day or a request for
something else is not a clear yes, so the agent asks again instead of writing. These are still
a yes when the reply agrees first:
- a reason after it: "oo sige, para hindi na maabala"
- the proposed day repeated: "opo, sa Lunes na lang po"
- a side question: "yes please, pwede pa ba i-move ulit after?"
"""

import re
from datetime import date, timedelta
from enum import Enum


class Answer(Enum):
    YES = "yes"
    NO = "no"
    UNCLEAR = "unclear"


STRONG_YES = {
    "yes", "yep", "yup", "yeah", "confirm", "confirmed", "oo", "opo", "oho",
}  # fmt: skip
YES_WORDS = STRONG_YES | {
    "ye", "sure", "ok", "okay", "okey", "oki", "oks", "go", "goods", "game", "correct", "right",
    "sige", "tama", "ayos", "push",
}  # fmt: skip
# Only a yes when they're nearly the whole message: "o" also means "or", "g" and "k" are chat slang.
SHORT_YES = {"o", "g", "k", "y"}
NO_WORDS = {
    "no", "nope", "nah", "not", "dont", "don't", "cancel", "stop", "wait", "wrong",
    "hindi", "di", "huwag", "wag", "ayaw", "ayoko", "teka", "mali", "hwag", "hnd", "hinde",
}  # fmt: skip
# A condition or a different request, wherever it appears.
CHANGE_WORDS = {
    "pero", "but", "kaso", "except", "instead", "maybe", "baka", "kung", "if", "unless",
    "iba", "ibang", "other", "another", "different", "change", "palitan", "maaga", "earlier",
    "later", "refund",
}  # fmt: skip
# These undo a yes even inside the reason after it.
TAKEBACKS = {"pero", "but", "kaso", "instead", "cancel", "stop", "wait", "teka", "huwag", "wag"}
FILLERS = {"po", "please", "pls", "na", "yan", "yun", "sir", "maam", "ma'am", "boss", "thanks"}
REASON = re.compile(r"\b(para|kasi|kase|kse|dahil|because|so that)\b")
# Says nothing about the change: "oo nga pala" is "oh right", "kung sakali" is "just in case".
IGNORED = re.compile(r"\bo+(po)? nga( po)?( pala)?\b|\b(kung sakali|just in case)\b")

WEEKDAYS = {
    name: n
    for n, names in enumerate(
        (
            "monday mon lunes",
            "tuesday tue tues martes",
            "wednesday wed miyerkules miyerkoles myerkules",
            "thursday thu thurs huwebes webes",
            "friday fri biyernes byernes",
            "saturday sat sabado",
            "sunday linggo",
        )
    )
    for name in names.split()
}
MONTHS = {
    name: n
    for n, names in enumerate(
        (
            "january jan enero",
            "february feb pebrero",
            "march mar marso",
            "april apr abril",
            "mayo",  # not "may": that's "there is" in Tagalog
            "june jun hunyo",
            "july jul hulyo",
            "august aug agosto",
            "september sept sep setyembre",
            "october oct oktubre",
            "november nov nobyembre",
            "december dec disyembre",
        ),
        1,
    )
    for name in names.split()
}
MONTH_DAY = re.compile(rf"\b({'|'.join(MONTHS)})\.? (\d{{1,2}})\b")


def names_only(text: str, target: date, today: date) -> bool | None:
    """True if every day named in the text is the target, False if another day is, None if no
    day is named."""
    matches = [
        (MONTHS[month], int(day)) == (target.month, target.day)
        for month, day in MONTH_DAY.findall(text)
    ]
    for word in re.findall(r"[a-z]+", text):
        if word in WEEKDAYS:
            matches.append(WEEKDAYS[word] == target.weekday())
        elif word in ("bukas", "bkas", "tomorrow", "tom"):
            matches.append(target == today + timedelta(days=1))
    return all(matches) if matches else None


def classify_answer(text: str, target: date | None = None, today: date | None = None) -> Answer:
    """`target` is the proposed delivery date, when the change is a reschedule."""
    cleaned = IGNORED.sub(" ", text.lower().replace("’", "'"))
    words = re.findall(r"[a-z']+", cleaned)
    if not words:
        return Answer.UNCLEAR
    if len(words) <= 3 and SHORT_YES & set(words):
        words.append("yes")

    # Leave out the reason, if they agreed before giving one.
    if (reason := REASON.search(cleaned)) and YES_WORDS & set(
        re.findall(r"[a-z']+", cleaned[: reason.start()])
    ):
        if TAKEBACKS & set(re.findall(r"[a-z']+", cleaned[reason.end() :])):
            return Answer.UNCLEAR
        words = re.findall(r"[a-z']+", cleaned[: reason.start()])

    # A yes comes early. Later on it's usually about something else ("sana tama po yung number").
    agreed = bool(YES_WORDS & set(words[:5]))
    if NO_WORDS & set(words):
        return Answer.UNCLEAR if words[0] in YES_WORDS else Answer.NO
    if not agreed or CHANGE_WORDS & set(words):
        return Answer.UNCLEAR

    day_ok = names_only(cleaned, target, today) if target and today else None
    if day_ok is False:
        return Answer.UNCLEAR
    # "na lang", "nalang" and "basta" often ask for something else. Fine if it's the same day.
    if ("na lang" in cleaned or {"nalang", "basta"} & set(words)) and not day_ok:
        return Answer.UNCLEAR
    if "?" in cleaned or "ba" in words:
        # only a side question after a full yes, not "ok ba yung Saturday?"
        first = re.findall(r"[a-z']+", re.split(r"[,.!?;\n]|\band\b|\btapos\b", cleaned.strip())[0])
        if not (STRONG_YES & set(first) and set(first) <= YES_WORDS | FILLERS):
            return Answer.UNCLEAR
    return Answer.YES
