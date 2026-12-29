from datetime import date

import pytest

from app.rules.confirm import Answer, classify_answer


@pytest.mark.parametrize(
    "text",
    ["oo", "Oo sige po", "opo", "sige", "yes", "Yes po!", "ok lang", "go", "tama po yan", "G"],
)
def test_yes(text):
    assert classify_answer(text) is Answer.YES


@pytest.mark.parametrize(
    "text",
    ["hindi", "wag na po", "huwag", "no", "ayoko", "teka lang", "mali yung date", "di pwede"],
)
def test_no(text):
    assert classify_answer(text) is Answer.NO


@pytest.mark.parametrize(
    "text",
    [
        "sige pero sa Friday na lang",  # yes, but a different change
        "ok ba yung Saturday?",  # a question, not an answer
        "Saturday na lang",
        "salamat",
        "",
        "...",
    ],
)
def test_unclear(text):
    assert classify_answer(text) is Answer.UNCLEAR


# ---- replies to "move it to <day>?", today = Wed, Dec 2, 2026 ------------------------------

TODAY = date(2026, 12, 2)
THU, MON = date(2026, 12, 3), date(2026, 12, 7)


@pytest.mark.parametrize(
    ("text", "target"),
    [
        ("oo sige po, sa monday na lang po, december 7. thank you po!", MON),
        ("oo sige po, pwedeng bukas na lang para hindi na magutom yung mga baboy ko", THU),
        ("oo, sige po payag na payag ako dun, basta bukas na talaga ha para di na mastress", THU),
        ("yes please po, pwede pa ba namin i-move ulit to after nito kung sakali?", MON),
        ("yes please, and can i still move it again after this?", MON),
        ("opo, sa Lunes na lang po", MON),
        ("sige po kasi wala ako sa bahay", MON),
    ],
)
def test_yes_with_a_reason_the_same_day_or_a_side_question(text, target):
    assert classify_answer(text, target, TODAY) is Answer.YES


@pytest.mark.parametrize(
    "text",
    [
        "oo sige, sa friday na lang",  # another day
        "yes, December 8 please",
        "sige bukas",
        "sige, para matapos na, pero sa friday",  # takes it back after the reason
        "oo, pwede ba mas maaga?",
        "yes but not monday",
        "ok ba yung Monday?",
        "oo nga pala, 6265 po yung number",  # "oh right", not yes
        "ay opo nga po pala, 6265",
        "eto po, yung huling apat po ay 6265 yun, sana tama po yung natandaan ko",
        "bukas o sa lunes",  # "o" is "or" here
        "sige na lang",
        "monday",
    ],
)
def test_not_a_clear_yes_to_monday(text):
    assert classify_answer(text, MON, TODAY) is not Answer.YES


def test_a_no_is_still_a_no():
    for text in ("hindi na po, salamat", "wag na lang po", "no, keep monday"):
        assert classify_answer(text, MON, TODAY) is Answer.NO


def test_claims_have_no_day_so_na_lang_stays_unclear():
    assert classify_answer("sige i-refund nyo na lang") is Answer.UNCLEAR
    assert classify_answer("oo sige po, paki-file na kasi sayang oras namin") is Answer.YES
