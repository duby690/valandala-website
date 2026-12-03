FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN groupadd --system --gid 10001 valandala \
    && useradd --system --uid 10001 --gid valandala --no-create-home valandala

WORKDIR /app/backend

COPY backend/requirements.production.txt ./
RUN pip install --no-cache-dir -r requirements.production.txt

COPY backend/server.py backend/waitlist_emails.py ./
COPY frontend/public/valandala-landing.html /app/frontend/public/
COPY frontend/public/assets/ /app/frontend/public/assets/

USER valandala

EXPOSE 8001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8001/api/', timeout=3).close()"]
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
