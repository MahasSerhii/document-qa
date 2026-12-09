import io
import subprocess
from http import HTTPStatus
from pathlib import Path

import pymupdf
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont

import main
from main import app

client = TestClient(app)


def text_pdf(*pages: str) -> bytes:
    document = pymupdf.open()
    for text in pages:
        document.new_page().insert_text((72, 72), text)
    return document.tobytes()


UNICODE_FONTS = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans.ttf",
    "/Library/Fonts/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
)
FONT_SIZE = 56


def unicode_font() -> ImageFont.FreeTypeFont | None:
    for path in UNICODE_FONTS:
        if Path(path).exists():
            return ImageFont.truetype(path, FONT_SIZE)
    return None


def picture(text: str, kind: str, font: ImageFont.FreeTypeFont | None = None) -> bytes:
    image = Image.new("RGB", (900, 200), "white")
    chosen = font or ImageFont.load_default(size=64)
    ImageDraw.Draw(image).text((30, 60), text, fill="black", font=chosen)
    buffer = io.BytesIO()
    image.save(buffer, kind)
    return buffer.getvalue()


def post(name: str, data: bytes):
    return client.post("/parse", files={"file": (name, data)})


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_reads_text_pdf_page_by_page():
    body = post(
        "a.pdf", text_pdf("First page has enough words", "Second page also has words")
    ).json()
    assert [page["page"] for page in body["pages"]] == [1, 2]
    assert "Second page" in body["pages"][1]["text"]


@pytest.mark.parametrize(("kind", "name"), [("PNG", "scan.png"), ("JPEG", "scan.jpg")])
def test_reads_text_from_images_with_ocr(kind, name):
    body = post(name, picture("INVOICE 2024 TOTAL", kind)).json()
    assert "INVOICE" in body["pages"][0]["text"].upper()


def test_reads_a_scanned_pdf_with_ocr():
    scanned = pymupdf.open()
    page = scanned.new_page()
    page.insert_image(page.rect, stream=picture("SCANNED CONTRACT", "PNG"))
    body = post("scan.pdf", scanned.tobytes()).json()
    assert "SCANNED" in body["pages"][0]["text"].upper()


def test_rejects_unknown_type_and_broken_file():
    assert post("a.exe", b"MZ").status_code == HTTPStatus.UNSUPPORTED_MEDIA_TYPE
    assert post("a.pdf", b"not a pdf").status_code == HTTPStatus.UNPROCESSABLE_ENTITY


def installed_languages() -> set[str]:
    listing = subprocess.run(
        ["tesseract", "--list-langs"], capture_output=True, text=True, check=False
    ).stdout
    return {line.strip() for line in listing.splitlines()[1:]}


@pytest.mark.parametrize(
    ("language", "text", "expected"),
    [
        ("deu", "GRÖSSE ÜBER STRASSE", "STRASSE"),
        ("ces", "FAKTURA ČÍSLO 2024", "FAKTURA"),
        ("ukr", "РАХУНОК ЗА ПОСЛУГИ", "РАХУНОК"),
    ],
)
def test_reads_text_in_each_supported_language(language, text, expected):
    if language not in installed_languages():
        pytest.skip(f"tesseract language data for {language} is not installed")
    font = unicode_font()
    if font is None:
        pytest.skip("no font with Czech and Cyrillic letters is installed")
    body = post("scan.png", picture(text, "PNG", font)).json()
    assert expected in body["pages"][0]["text"].upper()


def test_stops_at_the_page_limit(monkeypatch):
    monkeypatch.setattr(main, "MAX_PAGES", 2)
    body = post("long.pdf", text_pdf("one one", "two two", "three three")).json()
    assert [page["page"] for page in body["pages"]] == [1, 2]


def test_a_blank_page_gives_empty_text_not_an_error():
    blank = pymupdf.open()
    blank.new_page()
    response = post("blank.pdf", blank.tobytes())
    assert response.status_code == HTTPStatus.OK
    assert response.json()["pages"][0]["text"].strip() == ""
