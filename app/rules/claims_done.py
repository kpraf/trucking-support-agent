"""Catches a reply that says a change is done while it's still waiting for the customer's yes."""

import re

DONE = re.compile(
    r"\b("
    r"na-?i?-?(re-?sched\w*|file|lipat|move|update|save|book)"  # na-reschedule, nailipat, nai-file
    r"|inilipat ko|nalipat"
    r"|(has|have) been (moved|rescheduled|filed|updated|changed)"
    r"|(is|are) now (moved|rescheduled|scheduled)"
    r"|i('ve| have)( successfully)? (moved|rescheduled|filed|updated)"
    r"|successfully (moved|rescheduled|filed|updated)"
    r")\b",
    re.I,
)
NOT_YET = re.compile(r"(hindi pa|di pa|not|n't|once|kapag|bago|before)\W+(\w+\W+){0,3}$", re.I)


def says_done(reply: str) -> bool:
    return any(not NOT_YET.search(reply[: m.start()]) for m in DONE.finditer(reply))
