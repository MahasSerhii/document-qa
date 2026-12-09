import os
from http import HTTPStatus
from pathlib import PurePath
from typing import Annotated

import pymupdf
from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel

OCR_LANGUAGES = os.getenv("OCR_LANGUAGES", "eng+ukr+ces+deu")
OCR_DPI = 200
MIN_TEXT_CHARS = 20
MAX_PAGES = int(os.getenv("MAX_PAGES", "300"))
SUPPORTED_TYPES = {"pdf", "png", "jpg", "jpeg", "webp"}


class Page(BaseModel):
    page: int
    text: str


class ParseResult(BaseModel):
    pages: list[Page]


class Health(BaseModel):
    status: str


app = FastAPI(title="Document parser")


def read_page(page: pymupdf.Page) -> str:
    text = str(page.get_text()).strip()
    if len(text) >= MIN_TEXT_CHARS:
        return text
    ocr = page.get_textpage_ocr(language=OCR_LANGUAGES, dpi=OCR_DPI, full=True)
    return str(page.get_text(textpage=ocr)).strip()


@app.get("/health", status_code=HTTPStatus.OK)
def health() -> Health:
    return Health(status="ok")


@app.post("/parse", status_code=HTTPStatus.OK)
def parse(file: Annotated[UploadFile, File()]) -> ParseResult:
    kind = PurePath(file.filename or "").suffix.lstrip(".").lower()
    if kind not in SUPPORTED_TYPES:
        raise HTTPException(
            status_code=HTTPStatus.UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported file type: {kind or 'unknown'}",
        )
    try:
        document = pymupdf.open(stream=file.file.read(), filetype=kind)
    except Exception as error:
        raise HTTPException(
            status_code=HTTPStatus.UNPROCESSABLE_ENTITY, detail="The file could not be opened"
        ) from error
    count = min(document.page_count, MAX_PAGES)
    pages = [Page(page=n + 1, text=read_page(document.load_page(n))) for n in range(count)]
    return ParseResult(pages=pages)
